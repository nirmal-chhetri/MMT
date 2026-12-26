(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['strip-html'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  const DROP_CONTENT = new Set(['script', 'style', 'noscript', 'template']);
  const BLOCK_TAGS = new Set('address article aside blockquote br dd div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section table tr'.split(' '));
  const ENT = Object.assign(Object.create(null), {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
    mdash: '—', ndash: '–', hellip: '…', copy: '©', reg: '®', trade: '™', euro: '€'
  });

  function decodeEntities(str) {
    return str.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (full, body) => {
      if (body[0] === '#') {
        const hex = body[1] === 'x' || body[1] === 'X';
        const cp = parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10);
        if (!Number.isInteger(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) return '\uFFFD';
        return String.fromCodePoint(cp);
      }
      const low = body.toLowerCase();
      return Object.prototype.hasOwnProperty.call(ENT, low) ? ENT[low] : full;
    });
  }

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

  function stripHtml(input, mode = 'Plain text (preserve paragraphs)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
    const src = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    let rawOut = '';
    let i = 0;
    const n = src.length;

    while (i < n) {
      if (src[i] !== '<') {
        const next = src.indexOf('<', i);
        rawOut += next === -1 ? src.slice(i) : src.slice(i, next);
        i = next === -1 ? n : next;
        continue;
      }
      if (src.startsWith('<!--', i)) {
        const end = src.indexOf('-->', i + 4);
        i = end === -1 ? n : end + 3;
        continue;
      }
      if (src.startsWith('<![CDATA[', i)) {
        const end = src.indexOf(']]>', i + 9);
        rawOut += end === -1 ? src.slice(i + 9) : src.slice(i + 9, end);
        i = end === -1 ? n : end + 3;
        continue;
      }
      const end = findTagEnd(src, i + 1);
      if (end === -1) break;
      const inner = src.slice(i + 1, end).trim();
      i = end + 1;
      if (!inner || inner[0] === '!' || inner[0] === '?') continue;

      const isClose = inner[0] === '/';
      const rawName = (isClose ? inner.slice(1) : inner).trim().split(/[\s/]/)[0].toLowerCase();

      if (!isClose && DROP_CONTENT.has(rawName) && !inner.endsWith('/')) {
        const closeRe = new RegExp(`</${rawName}\\b[^>]*>`, 'gi');
        closeRe.lastIndex = i;
        const m = closeRe.exec(src);
        i = m ? m.index + m[0].length : n;
        continue;
      }
      if (BLOCK_TAGS.has(rawName)) {
        rawOut += '\n';
      } else if (rawName === 'td' || rawName === 'th') {
        rawOut += isClose ? '\t' : '';
      }
    }

    const decoded = decodeEntities(rawOut);
    if (mode === 'Single line') {
      return decoded.replace(/\s+/g, ' ').trim();
    }
    return decoded
      .split('\n')
      .map(l => l.replace(/[ \t]+/g, ' ').trim())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  return {
    MAX_INPUT_BYTES, stripHtml,
    panelConfig: {
      sample: '<article><h1>Local Tools</h1><style>.x{color:red}</style><script>alert(1)</script><p>Fast &amp; <b>private</b> &mdash; zero network.</p></article>',
      modes: ['Plain text (preserve paragraphs)', 'Single line'],
      placeholder: 'Paste HTML markup here to extract plain text…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: stripHtml
    }
  };
}));

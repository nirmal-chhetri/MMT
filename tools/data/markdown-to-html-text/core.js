(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["markdown-to-html-text"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 250000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 250,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function safeHref(url) {
    const u = url.trim();
    if (/^(?:https?:|mailto:|#|\/)/i.test(u)) return esc(u);
    return '#';
  }
  function inline(text) {
    let s = esc(text);
    const codes = [];
    s = s.replace(/`([^`]+)`/g, (_, c) => { codes.push('<code>' + c + '</code>'); return '\u0000C' + (codes.length - 1) + '\u0000'; });
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => '<a href="' + safeHref(url) + '">' + label + '</a>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    return s.replace(/\u0000C(\d+)\u0000/g, (_, idx) => codes[Number(idx)]);
  }
  function mdToHtml(md) {
    const lines = md.replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const l = lines[i];
      if (!l.trim()) { i++; continue; }
      if (/^```/.test(l)) {
        const lang = l.slice(3).trim().replace(/[^a-z0-9_-]/gi, '');
        const buf = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i++; }
        if (i < lines.length) i++;
        out.push('<pre><code' + (lang ? ' class="language-' + lang + '"' : '') + '>' + esc(buf.join('\n')) + '</code></pre>');
        continue;
      }
      const hm = /^(#{1,6})\s+(.*)$/.exec(l);
      if (hm) { const n = hm[1].length; out.push('<h' + n + '>' + inline(hm[2].trim()) + '</h' + n + '>'); i++; continue; }
      if (/^(?:---+|[*]{3,}|___+)$/.test(l.trim())) { out.push('<hr>'); i++; continue; }
      if (/^>\s?/.test(l)) {
        const buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, '')); i++; }
        out.push('<blockquote><p>' + inline(buf.join(' ')) + '</p></blockquote>');
        continue;
      }
      if (/^[-*+]\s+/.test(l)) {
        const items = [];
        while (i < lines.length && /^[-*+]\s+/.test(lines[i])) { items.push('  <li>' + inline(lines[i].replace(/^[-*+]\s+/, '')) + '</li>'); i++; }
        out.push('<ul>\n' + items.join('\n') + '\n</ul>');
        continue;
      }
      if (/^\d+\.\s+/.test(l)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i])) { items.push('  <li>' + inline(lines[i].replace(/^\d+\.\s+/, '')) + '</li>'); i++; }
        out.push('<ol>\n' + items.join('\n') + '\n</ol>');
        continue;
      }
      const p = [];
      while (i < lines.length && lines[i].trim() && !/^(?:#{1,6}\s|```|>|[-*+]\s|\d+\.\s)/.test(lines[i])) { p.push(lines[i].trim()); i++; }
      out.push('<p>' + inline(p.join(' ')) + '</p>');
    }
    return out.join('\n');
  }
  function run(input, mode = 'HTML fragment (escaped)') {
    assertInput(input);
    const frag = mdToHtml(input);
    if (mode.startsWith('Standalone')) {
      return assertOutput('<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Document</title></head>\n<body>\n' + frag + '\n</body>\n</html>');
    }
    return assertOutput(frag);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "# Offline Guide\n\nWrite **bold**, *italic*, and `code` with [safe links](https://example.invalid).\n\n- Fast\n- Zero network",
      modes: ["HTML fragment (escaped)","Standalone HTML5 document"],
      code: true,
      placeholder: "Paste Markdown text to convert to HTML…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

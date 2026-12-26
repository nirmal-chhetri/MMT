(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["xml-to-json"] = factory();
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

const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  function unesc(s) {
    return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, g) => {
      if (g[0] === '#') {
        const cp = g[1] === 'x' || g[1] === 'X' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
        return Number.isFinite(cp) && cp >= 0 && cp <= 0x10FFFF ? String.fromCodePoint(cp) : m;
      }
      return ENT[g] ?? m;
    });
  }
  function setSafe(obj, k, v) {
    if (BLOCKED.has(k)) throw new Error('Unsafe XML element or attribute name "' + k + '".');
    Object.defineProperty(obj, k, { value: v, enumerable: true, writable: true, configurable: true });
  }
  function parseXml(xml, keepAttrs) {
    if (/<!(?:DOCTYPE|ENTITY)\b/i.test(xml)) throw new Error('DOCTYPE and ENTITY declarations are disabled for security.');
    let i = 0, nodes = 0;
    const len = xml.length;
    const root = { tag: '#root', attrs: null, children: [], text: '' };
    const stack = [root];
    while (i < len) {
      const lt = xml.indexOf('<', i);
      if (lt === -1) {
        stack[stack.length - 1].text += unesc(xml.slice(i));
        break;
      }
      if (lt > i) stack[stack.length - 1].text += unesc(xml.slice(i, lt));
      if (xml.startsWith('<!--', lt)) {
        const end = xml.indexOf('-->', lt + 4);
        if (end === -1) throw new Error('Unterminated XML comment.');
        i = end + 3; continue;
      }
      if (xml.startsWith('<![CDATA[', lt)) {
        const end = xml.indexOf(']]>', lt + 9);
        if (end === -1) throw new Error('Unterminated CDATA section.');
        stack[stack.length - 1].text += xml.slice(lt + 9, end);
        i = end + 3; continue;
      }
      if (xml.startsWith('<?', lt)) {
        const end = xml.indexOf('?>', lt + 2);
        if (end === -1) throw new Error('Unterminated XML processing instruction.');
        i = end + 2; continue;
      }
      const gt = xml.indexOf('>', lt + 1);
      if (gt === -1) throw new Error('Unterminated XML tag.');
      const raw = xml.slice(lt + 1, gt).trim();
      i = gt + 1;
      if (raw.startsWith('/')) {
        const closeName = raw.slice(1).trim();
        const top = stack.pop();
        if (!top || top.tag !== closeName) throw new Error('Mismatched closing tag </' + closeName + '>.');
        continue;
      }
      const selfClose = raw.endsWith('/');
      const body = selfClose ? raw.slice(0, -1).trim() : raw;
      const mName = /^([A-Za-z_][\w:.-]*)/.exec(body);
      if (!mName) throw new Error('Invalid XML tag near "' + body.slice(0, 20) + '".');
      const tag = mName[1];
      if (BLOCKED.has(tag)) throw new Error('Unsafe XML element name "' + tag + '".');
      if (++nodes > 50000) throw new Error('XML exceeds the 50,000-node limit.');
      if (stack.length > 32) throw new Error('XML nesting exceeds 32 levels.');
      const attrs = Object.create(null);
      let hasAttr = false;
      const rest = body.slice(tag.length);
      for (const m of rest.matchAll(/([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
        setSafe(attrs, m[1], unesc(m[2] ?? m[3] ?? ''));
        hasAttr = true;
      }
      const el = { tag, attrs: keepAttrs && hasAttr ? attrs : null, children: [], text: '' };
      stack[stack.length - 1].children.push(el);
      if (!selfClose) stack.push(el);
    }
    if (stack.length !== 1) throw new Error('Unclosed XML tag <' + stack[stack.length - 1].tag + '>.');
    function toVal(el) {
      const txt = el.text.trim();
      if (!el.children.length && !el.attrs) return txt;
      const obj = Object.create(null);
      if (el.attrs) setSafe(obj, '@attributes', el.attrs);
      for (const ch of el.children) {
        const cv = toVal(ch);
        if (Object.prototype.hasOwnProperty.call(obj, ch.tag)) {
          obj[ch.tag] = Array.isArray(obj[ch.tag]) ? [...obj[ch.tag], cv] : [obj[ch.tag], cv];
        } else {
          setSafe(obj, ch.tag, cv);
        }
      }
      if (txt) setSafe(obj, '#text', txt);
      return obj;
    }
    const out = Object.create(null);
    for (const ch of root.children) setSafe(out, ch.tag, toVal(ch));
    return out;
  }
  function run(input, mode = 'Pretty JSON (with @attributes)') {
    assertInput(input);
    const trimmed = input.trim();
    if (!trimmed) return '{}';
    const keepAttrs = !mode.startsWith('Compact');
    const obj = parseXml(trimmed, keepAttrs);
    return assertOutput(JSON.stringify(obj, null, keepAttrs ? 2 : 0));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "<?xml version=\"1.0\"?>\n<catalog version=\"2\">\n  <tool id=\"1\">JSON &amp; XML</tool>\n  <tool id=\"2\"><![CDATA[Fast <local>]]></tool>\n</catalog>",
      modes: ["Pretty JSON (with @attributes)","Compact JSON (values only)"],
      code: true,
      placeholder: "Paste XML document to parse into JSON…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

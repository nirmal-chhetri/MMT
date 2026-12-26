(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['svg-sanitize'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 500000;
  const MAX_DEPTH = 128;
  const encoder = new TextEncoder();

  const CAMEL_TAGS = Object.create(null);
  const ALLOWED_TAGS = new Set(
    'svg g defs symbol use title desc metadata path rect circle ellipse line polyline polygon text tspan stop pattern mask marker image filter animate set mpath switch a'.split(' ')
  );
  for (const name of 'textPath linearGradient radialGradient clipPath feGaussianBlur feOffset feBlend feColorMatrix feComponentTransfer feFuncA feFuncR feFuncG feFuncB feMerge feMergeNode feFlood feComposite feDropShadow animateTransform animateMotion'.split(' ')) {
    const low = name.toLowerCase();
    CAMEL_TAGS[low] = name;
    ALLOWED_TAGS.add(low);
  }

  const DROP_SUBTREE = new Set('script foreignobject style iframe object embed applet frame frameset noscript noembed template'.split(' '));
  const ALLOWED_ATTRS = new Set(
    'xmlns xmlns:xlink id class width height x y x1 y1 x2 y2 cx cy r rx ry d points fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-miterlimit stroke-opacity opacity transform offset stop-color stop-opacity clip-path clip-rule mask filter font-family font-size font-weight font-style text-anchor dominant-baseline dx dy rotate method spacing orient marker-start marker-mid marker-end from to by values dur begin end type in in2 result mode operator k1 k2 k3 k4 flood-color flood-opacity lang xml:space role aria-label aria-labelledby aria-hidden focusable tabindex version href xlink:href'.split(' ')
  );
  const CAMEL_ATTRS = Object.create(null);
  for (const attr of 'viewBox gradientUnits gradientTransform spreadMethod patternUnits patternTransform patternContentUnits clipPathUnits maskUnits maskContentUnits filterUnits primitiveUnits preserveAspectRatio textLength lengthAdjust startOffset markerWidth markerHeight refX refY markerUnits attributeName attributeType repeatCount repeatDur calcMode keyTimes keySplines stdDeviation baseProfile'.split(' ')) {
    const low = attr.toLowerCase();
    CAMEL_ATTRS[low] = attr;
    ALLOWED_ATTRS.add(low);
  }
  const URL_ATTRS = new Set('fill stroke clip-path mask filter marker-start marker-mid marker-end'.split(' '));
  const ANIM_TAGS = new Set('animate animatetransform animatemotion set'.split(' '));
  const NAMED_ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

  const cpStr = c => (c > 0 && c <= 0x10ffff && (c < 0xd800 || c > 0xdfff) ? String.fromCodePoint(c) : '');
  const decEnt = s => s.replace(/&(?:#x([0-9a-f]+)|#([0-9]+)|(amp|lt|gt|quot|apos));?/gi, (m, hx, dc, nm) =>
    nm ? (m.endsWith(';') ? NAMED_ENT[nm.toLowerCase()] : m) : cpStr(parseInt(hx || dc, hx ? 16 : 10)));
  const unescCss = s => s.replace(/\\([0-9a-f]{1,6})[\t\n\f\r ]?/gi, (_, h) => cpStr(parseInt(h, 16))).replace(/\\(.)/g, '$1');
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const stripCtrl = s => decEnt(s).replace(/[\u0000-\u0020\u007f]+/g, '');
  const FRAG_RE = /^#[A-Za-z_][A-Za-z0-9_.:-]*$/;
  const isFrag = v => FRAG_RE.test(stripCtrl(v));

  function hasUnsafeUrl(raw) {
    const dec = decEnt(raw), d = unescCss(dec).replace(/[\u0000-\u0020\u007f]+/g, '');
    if (/\\/.test(dec) || /(?:expression|image-set|cross-fade|src)\s*\(|javascript:|vbscript:|data:|https?:|\/\//i.test(d)) return true;
    if (/url\(/i.test(d)) {
      const re = /url\(([^)]*)\)/gi;
      let m, last = 0, n = 0;
      while ((m = re.exec(d))) {
        n++;
        if (!FRAG_RE.test(m[1].replace(/^['"]|['"]$/g, ''))) return true;
        last = re.lastIndex;
      }
      if (!n || /url\(/i.test(d.slice(last))) return true;
    }
    return false;
  }

  function parseAttrs(src) {
    const attrs = [];
    for (let i = 0; i < src.length;) {
      while (i < src.length && /[\s/]/.test(src[i])) i++;
      if (i >= src.length) break;
      const s = i;
      while (i < src.length && !/[\s=/>]/.test(src[i])) i++;
      const name = src.slice(s, i);
      if (!name) { i++; continue; }
      while (i < src.length && /\s/.test(src[i])) i++;
      let value = '';
      if (src[i] === '=') {
        i++;
        while (i < src.length && /\s/.test(src[i])) i++;
        if (src[i] === '"' || src[i] === "'") {
          const q = src[i++], vs = i;
          while (i < src.length && src[i] !== q) i++;
          value = src.slice(vs, i);
          if (src[i] === q) i++;
        } else {
          const vs = i;
          while (i < src.length && !/[\s>]/.test(src[i])) i++;
          value = src.slice(vs, i);
        }
      }
      attrs.push({ name, value });
    }
    return attrs;
  }

  function findEnd(input, i, isDoctype) {
    let inBr = false, q = null;
    for (; i < input.length; i++) {
      const c = input[i];
      if (q) { if (c === q) q = null; }
      else if (c === '"' || c === "'") q = c;
      else if (isDoctype && c === '[') inBr = true;
      else if (isDoctype && c === ']' && inBr) inBr = false;
      else if (c === '>' && !inBr) return i;
    }
    return -1;
  }

  function sanitizeSvgDetailed(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 500,000 byte limit.');
    if (!input.trim()) throw new Error('Paste SVG markup to sanitize.');

    const removed = [], out = [], open = [], drop = [];
    let hasSvg = false, svgClosed = false;
    for (let i = 0; i < input.length;) {
      if (input[i] !== '<') {
        const next = input.indexOf('<', i);
        const raw = next === -1 ? input.slice(i) : input.slice(i, next);
        if (!drop.length && open.length && !svgClosed) out.push(esc(decEnt(raw)));
        i = next === -1 ? input.length : next;
        continue;
      }
      if (input.startsWith('<!--', i) || input.startsWith('<?', i)) {
        const end = input.indexOf(input[i + 1] === '!' ? '-->' : '?>', i + 2);
        i = end === -1 ? input.length : end + (input[i + 1] === '!' ? 3 : 2);
        removed.push('comment/pi');
        continue;
      }
      if (input.startsWith('<![CDATA[', i)) {
        const end = input.indexOf(']]>', i + 9);
        if (!drop.length && open.length && !svgClosed) out.push(esc(end === -1 ? input.slice(i + 9) : input.slice(i + 9, end)));
        i = end === -1 ? input.length : end + 3;
        continue;
      }
      if (input.startsWith('<!', i)) {
        const end = findEnd(input, i + 2, true);
        i = end === -1 ? input.length : end + 1;
        removed.push('declaration');
        continue;
      }

      const tagEnd = findEnd(input, i + 1, false);
      if (tagEnd === -1) throw new Error('Malformed SVG markup: unclosed "<" tag.');
      const inner = input.slice(i + 1, tagEnd).trim();
      i = tagEnd + 1;
      if (!inner) continue;

      if (inner[0] === '/') {
        const closeLow = inner.slice(1).trim().split(/[\s/]+/)[0].toLowerCase();
        if (drop.length) { if (drop[drop.length - 1] === closeLow) drop.pop(); continue; }
        if (!ALLOWED_TAGS.has(closeLow) || svgClosed) continue;
        const idx = open.lastIndexOf(CAMEL_TAGS[closeLow] || closeLow);
        if (idx !== -1) {
          while (open.length > idx) out.push(`</${open.pop()}>`);
          if (open.length === 0 && hasSvg) svgClosed = true;
        }
        continue;
      }

      const selfClose = inner.endsWith('/');
      const body = selfClose ? inner.slice(0, -1) : inner;
      const sp = body.search(/[\s/]/);
      const rawTag = (sp === -1 ? body : body.slice(0, sp)).trim();
      const lowTag = rawTag.toLowerCase();

      if (drop.length) { if (!selfClose && DROP_SUBTREE.has(lowTag)) drop.push(lowTag); continue; }
      if (DROP_SUBTREE.has(lowTag) || !ALLOWED_TAGS.has(lowTag)) {
        removed.push(`<${rawTag}>`);
        if (!selfClose && (lowTag === 'script' || lowTag === 'style')) {
          const closeRe = new RegExp(`</${lowTag}(?:\\s[^>]*)?>`, 'gi');
          closeRe.lastIndex = i;
          const cm = closeRe.exec(input);
          i = cm ? cm.index + cm[0].length : input.length;
        } else if (!selfClose && DROP_SUBTREE.has(lowTag)) drop.push(lowTag);
        continue;
      }
      const tag = CAMEL_TAGS[lowTag] || lowTag;
      if (svgClosed || (!hasSvg && lowTag !== 'svg')) { removed.push(`<${rawTag}>`); continue; }

      const attrs = [], seenAttr = new Set();
      let blocked = false;
      for (const { name, value } of parseAttrs(sp === -1 ? '' : body.slice(sp + 1))) {
        const lowAttr = name.toLowerCase();
        if (lowAttr.startsWith('on') || lowAttr === 'style' || !ALLOWED_ATTRS.has(lowAttr) || seenAttr.has(lowAttr)) { removed.push(`@${name}`); continue; }
        if (ANIM_TAGS.has(lowTag) && lowAttr === 'attributename') {
          const target = stripCtrl(value).toLowerCase();
          if (target === 'href' || target === 'xlink:href' || target === 'style' || target.startsWith('on')) {
            blocked = true; removed.push(`<${tag} ${target}>`); break;
          }
        }
        if ((lowAttr === 'href' || lowAttr === 'xlink:href') && !isFrag(value)) { removed.push(`@${name}`); continue; }
        if (URL_ATTRS.has(lowAttr) && hasUnsafeUrl(value)) { removed.push(`@${name}`); continue; }
        if (ANIM_TAGS.has(lowTag) && (lowAttr === 'to' || lowAttr === 'from' || lowAttr === 'by' || lowAttr === 'values') && hasUnsafeUrl(value)) {
          removed.push(`@${name}`); continue;
        }
        if (lowAttr === 'xmlns') {
          if (lowTag !== 'svg' && stripCtrl(value) !== 'http://www.w3.org/2000/svg') { removed.push(`@${name}`); continue; }
          seenAttr.add(lowAttr); attrs.push(['xmlns', 'http://www.w3.org/2000/svg']); continue;
        }
        if (lowAttr === 'xmlns:xlink') {
          if (stripCtrl(value) !== 'http://www.w3.org/1999/xlink') { removed.push(`@${name}`); continue; }
          seenAttr.add(lowAttr); attrs.push(['xmlns:xlink', 'http://www.w3.org/1999/xlink']); continue;
        }
        seenAttr.add(lowAttr);
        attrs.push([CAMEL_ATTRS[lowAttr] || lowAttr, esc(decEnt(value)).replace(/"/g, '&quot;')]);
      }

      if (blocked) { if (!selfClose) drop.push(lowTag); continue; }
      if (lowTag === 'svg') {
        hasSvg = true;
        if (!seenAttr.has('xmlns')) attrs.unshift(['xmlns', 'http://www.w3.org/2000/svg']);
      }
      if (open.length + 1 > MAX_DEPTH) throw new Error(`SVG nesting exceeds the ${MAX_DEPTH}-level depth limit.`);

      const attrStr = attrs.map(([k, v]) => ` ${k}="${v}"`).join('');
      if (selfClose) { out.push(`<${tag}${attrStr}/>`); if (lowTag === 'svg' && open.length === 0) svgClosed = true; }
      else { open.push(tag); out.push(`<${tag}${attrStr}>`); }
    }

    while (open.length) out.push(`</${open.pop()}>`);
    const svg = out.join('').trim();
    if (!hasSvg || !svg) throw new Error('No valid <svg> root element found after sanitization.');
    return { svg, removedCount: removed.length, removedItems: [...new Set(removed)] };
  }

  function sanitizeSvg(input, mode = 'Sanitize SVG') {
    const { svg } = sanitizeSvgDetailed(input);
    return mode === 'Sanitize & compact' ? svg.replace(/>\s+</g, '><').trim() : svg;
  }

  return {
    MAX_INPUT_BYTES,
    sanitizeSvgDetailed,
    sanitizeSvg,
    panelConfig: {
      sample: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40" onload="alert(1)"><script>alert(1)</script><rect width="120" height="40" rx="8" fill="#2557db" style="filter:url(https://evil.invalid/x)"/><text x="60" y="25" text-anchor="middle" fill="#fff">MMT</text></svg>',
      modes: ['Sanitize SVG', 'Sanitize & compact'],
      placeholder: 'Paste SVG markup here…',
      limitText: 'Up to 500,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: sanitizeSvg
    }
  };
}));

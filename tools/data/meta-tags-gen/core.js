(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["meta-tags-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 16384;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 16,384 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function run(input, mode = 'SEO + Open Graph + Twitter') {
    assertInput(input);
    const m = new Map();
    for (const line of input.replace(/\r\n?/g, '\n').split('\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const eq = t.indexOf('=');
      if (eq === -1) throw new Error('Use "key=value" lines (e.g. title=My Page).');
      m.set(t.slice(0, eq).trim().toLowerCase(), t.slice(eq + 1).trim());
    }
    const title = m.get('title') || '';
    const desc = m.get('description') || '';
    const url = m.get('url') || '';
    const image = m.get('image') || '';
    if (!title && !desc) throw new Error('Include at least a "title=..." or "description=..." line.');
    for (const u of [url, image].filter(Boolean)) {
      if (!/^https?:\/\//i.test(u)) throw new Error('URLs must start with http:// or https://.');
    }
    const tags = [];
    if (mode !== 'Open Graph only') {
      if (title) tags.push('<title>' + esc(title) + '</title>');
      if (desc) tags.push('<meta name="description" content="' + esc(desc) + '">');
      if (url) tags.push('<link rel="canonical" href="' + esc(url) + '">');
      if (m.get('theme_color')) tags.push('<meta name="theme-color" content="' + esc(m.get('theme_color')) + '">');
    }
    if (mode !== 'Minimal SEO only') {
      tags.push('<meta property="og:type" content="website">');
      if (title) tags.push('<meta property="og:title" content="' + esc(title) + '">');
      if (desc) tags.push('<meta property="og:description" content="' + esc(desc) + '">');
      if (url) tags.push('<meta property="og:url" content="' + esc(url) + '">');
      if (image) tags.push('<meta property="og:image" content="' + esc(image) + '">');
    }
    if (mode === 'SEO + Open Graph + Twitter') {
      tags.push('<meta name="twitter:card" content="' + (image ? 'summary_large_image' : 'summary') + '">');
      if (title) tags.push('<meta name="twitter:title" content="' + esc(title) + '">');
      if (desc) tags.push('<meta name="twitter:description" content="' + esc(desc) + '">');
      if (image) tags.push('<meta name="twitter:image" content="' + esc(image) + '">');
    }
    return tags.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "title=MMT — Offline Microtools\ndescription=Fast, private browser tools with zero network tracking.\nurl=https://mmt.pages.dev/\nimage=https://mmt.pages.dev/og.png",
      modes: ["SEO + Open Graph + Twitter","Minimal SEO only","Open Graph only"],
      code: true,
      placeholder: "key=value lines: title, description, url, image, site, theme_color…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

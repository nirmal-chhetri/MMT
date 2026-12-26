(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["hreflang-tag-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 65536;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 65,536 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const LOCALE_RE = /^(?:x-default|[a-z]{2,3}(?:-[A-Za-z]{4})?(?:-(?:[A-Z]{2}|\d{3}))?)$/i;
  function run(input, mode = 'HTML <link> tags') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter at least one "locale | https://..." line.');
    const xml = mode.startsWith('XML');
    const out = [];
    for (const l of lines) {
      const parts = l.split(/\s*[|,]\s*|\s+/);
      if (parts.length < 2) throw new Error('Invalid line "' + l + '". Use "locale | https://example.invalid/".');
      const [loc, url] = parts;
      if (!LOCALE_RE.test(loc)) throw new Error('Invalid BCP-47 locale "' + loc + '".');
      if (!/^https?:\/\//i.test(url)) throw new Error('URL must start with http:// or https:// ("' + url + '").');
      out.push(xml
        ? '<xhtml:link rel="alternate" hreflang="' + esc(loc) + '" href="' + esc(url) + '" />'
        : '<link rel="alternate" hreflang="' + esc(loc) + '" href="' + esc(url) + '">');
    }
    return out.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "en | https://example.invalid/en/\nen-GB | https://example.invalid/en-gb/\nfr | https://example.invalid/fr/\nx-default | https://example.invalid/",
      modes: ["HTML <link> tags","XML Sitemap xhtml:link tags"],
      code: true,
      placeholder: "One per line: locale | https://example.invalid/path…",
      limitText: 'Up to 65,536 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

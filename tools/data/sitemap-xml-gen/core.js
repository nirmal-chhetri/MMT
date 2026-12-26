(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sitemap-xml-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 200,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

function escXml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }
  function run(input, mode = 'Minimal sitemap.xml') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter at least one http:// or https:// URL.');
    const seen = new Set();
    const entries = [];
    for (let i = 0; i < lines.length; i++) {
      const [rawUrl, rawDate] = lines[i].split(',').map(s => s.trim());
      let u;
      try { u = new URL(rawUrl); } catch { throw new Error('Invalid URL on line ' + (i + 1) + ': ' + rawUrl); }
      if (u.protocol !== 'http:' && u.protocol !== 'https:') {
        throw new Error('Line ' + (i + 1) + ': only http:// and https:// URLs are allowed.');
      }
      const href = u.toString();
      if (seen.has(href)) continue;
      seen.add(href);
      const parts = ['  <url>', '    <loc>' + escXml(href) + '</loc>'];
      if (rawDate) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) throw new Error('Invalid date "' + rawDate + '" on line ' + (i + 1) + '. Use YYYY-MM-DD.');
        parts.push('    <lastmod>' + rawDate + '</lastmod>');
      }
      if (mode === 'With changefreq & priority') {
        parts.push('    <changefreq>weekly</changefreq>', '    <priority>' + (entries.length === 0 ? '1.0' : '0.8') + '</priority>');
      }
      parts.push('  </url>');
      entries.push(parts.join('\n'));
    }
    return assertOutput('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.join('\n') + '\n</urlset>');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "https://example.invalid/\nhttps://example.invalid/tools/json/\nhttps://example.invalid/tools/yaml-json/",
      modes: ["Minimal sitemap.xml","With changefreq & priority"],
      code: true,
      placeholder: "Paste one https:// URL per line (optional \", YYYY-MM-DD\" date)…",
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));

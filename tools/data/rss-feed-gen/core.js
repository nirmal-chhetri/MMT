(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["rss-feed-gen"] = factory();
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

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  function safeUrl(u) {
    const t = String(u || '').trim();
    if (!/^https?:\/\//i.test(t)) throw new Error('URL must start with http:// or https:// ("' + t + '").');
    return t;
  }
  function fmtDate(d) {
    const dt = d ? new Date(d) : new Date('2026-01-01T00:00:00Z');
    return Number.isNaN(dt.getTime()) ? new Date('2026-01-01T00:00:00Z').toUTCString() : dt.toUTCString();
  }
  function run(input) {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    const hdrText = sep === -1 ? norm : norm.slice(0, sep);
    const itemText = sep === -1 ? '' : norm.slice(sep + 5);
    const meta = { title: 'Site Feed', link: 'https://example.invalid', description: 'Updates', language: 'en-us' };
    for (const l of hdrText.split('\n')) {
      const idx = l.indexOf(':');
      if (idx === -1) continue;
      const k = l.slice(0, idx).trim().toLowerCase(), v = l.slice(idx + 1).trim();
      if (k in meta && v) meta[k] = v;
    }
    safeUrl(meta.link);
    const items = itemText.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const [title = 'Untitled', link = meta.link, desc = '', date = ''] = l.split('|').map(s => s.trim());
      safeUrl(link);
      return [
        '    <item>',
        '      <title>' + esc(title) + '</title>',
        '      <link>' + esc(link) + '</link>',
        '      <guid isPermaLink="true">' + esc(link) + '</guid>',
        '      <description>' + esc(desc) + '</description>',
        '      <pubDate>' + esc(fmtDate(date)) + '</pubDate>',
        '    </item>'
      ].join('\n');
    });
    return assertOutput([
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0">',
      '  <channel>',
      '    <title>' + esc(meta.title) + '</title>',
      '    <link>' + esc(meta.link) + '</link>',
      '    <description>' + esc(meta.description) + '</description>',
      '    <language>' + esc(meta.language) + '</language>',
      ...items,
      '  </channel>',
      '</rss>'
    ].join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "title: MMT Changelog\nlink: https://example.invalid\ndescription: Offline microtools updates\n---\nWave 5 Released | https://example.invalid/wave-5 | Added 350 Tier-2 tools | 2026-12-24\nZero Network Audit | https://example.invalid/audit | Verified offline execution | 2026-12-23",
      modes: ["RSS 2.0 XML"],
      code: true,
      placeholder: "Header: title/link/description, then \"---\", then \"Item Title | URL | Summary | Date\"…",
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
